import { Mutation, Resolver, Query } from '@nestjs/graphql';
import { MemberService } from './member.service';
import {} from '@nestjs/common';

@Resolver()
export class MemberResolver {
	constructor(private readonly memberService: MemberService) {}

	@Mutation(() => String)
	public async singup(): Promise<string> {
		console.log('Mutation: signup');
		return 'signup executed';
	}

	@Mutation(() => String)
	public async login(): Promise<string> {
		console.log('Mutation: login');
		return 'login executed';
	}

	@Mutation(() => String)
	public async updateMember(): Promise<string> {
		console.log('Mutation: updateMember');
		return 'updateMember executed';
	}

	@Query(() => String)
	public async getMember(): Promise<string> {
		console.log('Query: getMember');
		return 'getMember executed';
	}
}
