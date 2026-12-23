import { Field, InputType } from '@nestjs/graphql';
import { IsNotEmpty } from 'class-validator';
import { ObjectId } from 'mongoose';
import { LikeGroup } from '../../enums/like.enum';

@InputType()
export class LikeInput {
	@IsNotEmpty()
	@Field(() => String)
	memberId: ObjectId; // kim like bosdi

	@IsNotEmpty()
	@Field(() => String)
	likeRefId: ObjectId; // nimaga bosdi (property, member yoki article ID'si)

	@IsNotEmpty()
	@Field(() => LikeGroup)
	likeGroup: LikeGroup; // u qaysi turdagi obyekt
}
